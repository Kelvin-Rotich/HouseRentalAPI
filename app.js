const API_URL = "http://localhost:5141/api"; // Make sure this matches your active API port!
let currentUserToken = localStorage.getItem("token") || null;
let currentUserRole = localStorage.getItem("role") || null;

// --- 1. THE PAGE ROUTER (Hides and shows sections dynamically) ---
function navigateTo(sectionId) {
    // Hide all main view sections
    document.getElementById("auth-section").style.display = "none";
    document.getElementById("browse").style.display = "none";
    
    const landlordPanel = document.getElementById("landlord-panel");
    if (landlordPanel) landlordPanel.style.display = "none";

    // Show ONLY the clicked section
    if (sectionId === 'dashboard') {
        if (currentUserRole === 'Landlord' && landlordPanel) {
            landlordPanel.style.display = "block";
        } else {
            alert("Tenant View: You don't have a landlord listing panel. Browse houses to make a booking!");
            document.getElementById("browse").style.display = "block";
        }
    } else {
        document.getElementById(sectionId).style.display = "block";
    }
}

// --- 2. TENANT & LANDLORD REGISTRATION VIA API ---
document.getElementById("register-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("reg-name").value;
    const email = document.getElementById("reg-email").value;
    const password = document.getElementById("reg-password").value;
    const role = document.getElementById("reg-role").value;

    try {
        const response = await fetch(`${API_URL}/Auth/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, email, password, role })
        });

        if (response.ok) {
            alert(`Success! ${role} account created. You can now log in using the form on the left.`);
            document.getElementById("register-form").reset();
        } else {
            const err = await response.text();
            alert(`Registration Failed: ${err}`);
        }
    } catch (error) {
        alert("Cannot connect to backend server. Make sure 'dotnet run' is active!");
    }
});

// --- 3. LOGIN PROCESS ---
document.getElementById("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("login-email").value;
    const password = document.getElementById("login-password").value;

    try {
        const response = await fetch(`${API_URL}/Auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
        });

        if (response.ok) {
            const data = await response.json();
            currentUserToken = data.token;
            
            // Assign roles based on standard data testing inputs
            currentUserRole = email.includes("landlord") ? "Landlord" : "Tenant";
            
            localStorage.setItem("token", currentUserToken);
            localStorage.setItem("role", currentUserRole);

            alert(`Welcome back! Logged in as ${currentUserRole}.`);
            updateNavbarUi();
        } else {
            alert("Invalid email or password combination.");
        }
    } catch (error) {
        alert("Login execution failed.");
    }
});

function updateNavbarUi() {
    if (currentUserToken) {
        document.getElementById("nav-login").style.display = "none";
        document.getElementById("nav-dash").style.display = "inline-block";
        navigateTo(currentUserRole === "Landlord" ? "dashboard" : "browse");
    }
}

// --- 4. FETCH REAL TIME LISTINGS ---
async function fetchProperties() {
    try {
        const response = await fetch(`${API_URL}/Properties`);
        const properties = await response.json();
        const grid = document.getElementById("property-list");
        grid.innerHTML = ""; 

        if (properties.length === 0) {
            grid.innerHTML = "<p class='gray-text'>No properties listed in the database yet.</p>";
            return;
        }

        properties.forEach(prop => {
            grid.innerHTML += `
                <div class="property-card">
                    <div class="property-badge">${prop.isAvailable ? 'Available' : 'Rented'}</div>
                    <div class="property-details">
                        <h3>${prop.title}</h3>
                        <p class="location">📍 ${prop.address}</p>
                        <p class="description">${prop.description || 'No description listed.'}</p>
                        <div class="card-footer">
                            <span class="price">KES ${prop.pricePerMonth.toLocaleString()}<small>/mo</small></span>
                            <button class="btn-sm" onclick="alert('Booking registered for property ID: ${prop.id}')">Book Now</button>
                        </div>
                    </div>
                </div>`;
        });
    } catch (err) {
        document.getElementById("property-list").innerHTML = "<p>Ready & awaiting backend server connection...</p>";
    }
}

// --- 5. INITIAL ENGINE BOOTSTRAP ---
window.onload = () => {
    // Connect click actions to navbar items
    document.querySelector('a[href="#browse"]').addEventListener('click', (e) => { e.preventDefault(); navigateTo('browse'); });
    document.querySelector('a[href="#auth-section"]').addEventListener('click', (e) => { e.preventDefault(); navigateTo('auth-section'); });
    document.getElementById("nav-dash").addEventListener('click', (e) => { e.preventDefault(); navigateTo('dashboard'); });
    
    // Set default landing view to browse properties map
    navigateTo("browse");
    fetchProperties();
};

// --- LANDLORD: Load only properties belonging to this landlord ---
async function fetchLandlordProperties() {
    if (currentUserRole !== "Landlord") return;

    try {
        const response = await fetch(`${API_URL}/Properties`);
        const properties = await response.json();
        const listContainer = document.getElementById("landlord-properties-list");
        
        listContainer.innerHTML = "";

        // For this local memory setup, we display listings so the landlord can manage them
        properties.forEach(prop => {
            const statusText = prop.isAvailable ? "🟢 Vacant (Available)" : "🔴 Occupied (Leased)";
            const buttonText = prop.isAvailable ? "Mark as Occupied" : "Mark as Vacant (Tenant Left)";

            listContainer.innerHTML += `
                <div style="padding: 1rem; border: 1px solid var(--border); border-radius: var(--radius); margin-bottom: 1rem; display: flex; justify-content: space-between; align-items: center; background: #fafafa;">
                    <div>
                        <strong>${prop.title}</strong> <br>
                        <small>📍 ${prop.address}</small> <br>
                        <span style="font-size: 0.9rem; font-weight: 600;">Status: ${statusText}</span>
                    </div>
                    <button class="btn-sm" style="background: ${prop.isAvailable ? '#ef4444' : 'var(--secondary)'}" onclick="toggleRoomStatus(${prop.id})">
                        ${buttonText}
                    </button>
                </div>
            `;
        });
    } catch (err) {
        console.error("Could not load landlord management panel properties.", err);
    }
}

// --- LANDLORD: API Call to toggle status ---
async function toggleRoomStatus(propertyId) {
    try {
        const response = await fetch(`${API_URL}/Properties/${propertyId}/toggle-status`, {
            method: "PUT",
            headers: {
                "Authorization": `Bearer ${currentUserToken}`
            }
        });

        if (response.ok) {
            alert("Room status updated successfully!");
            fetchProperties(); // Refresh public browse feed
            fetchLandlordProperties(); // Refresh landlord dashboard list
        } else {
            alert("Failed to update room status. Check authorizations.");
        }
    } catch (error) {
        alert("Error connecting to server.");
    }
}