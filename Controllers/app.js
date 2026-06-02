const API_URL = "http://localhost:5141/api";
let currentUserToken = localStorage.getItem("token") || null;
let currentUserRole = localStorage.getItem("role") || null;

// --- PAGE ROUTER: Shows one section and hides the rest ---
function navigateTo(sectionId) {
    // Hide all sections
    document.getElementById("auth-section").style.display = "none";
    document.getElementById("browse").style.display = "none";
    if (document.getElementById("landlord-panel")) {
        document.getElementById("landlord-panel").style.display = "none";
    }

    // Show the requested section
    if (sectionId === 'dashboard') {
        if (currentUserRole === 'Landlord') {
            document.getElementById("landlord-panel").style.display = "block";
        } else {
            alert("Tenant Dashboard: You have no properties to manage. Browse houses to book!");
            document.getElementById("browse").style.display = "block";
            return;
        }
    } else {
        document.getElementById(sectionId).style.display = "block";
    }
}

// --- AUTHENTICATION: Register User ---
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
            alert("Account created successfully! Please log in.");
            document.getElementById("register-form").reset();
        } else {
            const err = await response.text();
            alert(`Error: ${err}`);
        }
    } catch (error) {
        alert("Cannot connect to backend API server.");
    }
});

// --- AUTHENTICATION: Log In ---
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
            
            // Decode a simple role from what was typed (or manage via API context)
            currentUserRole = email.includes("landlord") ? "Landlord" : "Tenant";
            
            localStorage.setItem("token", currentUserToken);
            localStorage.setItem("role", currentUserRole);

            alert("Logged in successfully!");
            updateUiForLoggedInUser();
        } else {
            alert("Invalid credentials. Try again.");
        }
    } catch (error) {
        alert("Login failed. Check your API server connection.");
    }
});

// Update Menu Items based on logged-in status
function updateUiForLoggedInUser() {
    if (currentUserToken) {
        document.getElementById("nav-login").style.display = "none";
        document.getElementById("nav-dash").style.display = "inline-block";
        if (currentUserRole === "Landlord") {
            navigateTo("dashboard");
        } else {
            navigateTo("browse");
        }
    }
}

// --- PROPERTIES: Load live listings onto screen ---
async function fetchProperties() {
    try {
        const response = await fetch(`${API_URL}/Properties`);
        const properties = await response.json();
        const grid = document.getElementById("property-list");
        grid.innerHTML = ""; // Clear placeholders

        if(properties.length === 0) {
            grid.innerHTML = "<p>No properties listed yet.</p>";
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
                            <button class="btn-sm" onclick="bookProperty(${prop.id})">Book Now</button>
                        </div>
                    </div>
                </div>`;
        });
    } catch (err) {
        console.log("Could not load database houses dynamically.");
    }
}

// --- PROPERTIES: Landlord uploads house ---
document.getElementById("property-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = document.getElementById("prop-title").value;
    const address = document.getElementById("prop-address").value;
    const pricePerMonth = parseFloat(document.getElementById("prop-price").value);
    const description = document.getElementById("prop-desc").value;

    try {
        const response = await fetch(`${API_URL}/Properties`, {
            method: "POST",
            headers: { 
                "Content-Type": "application/json",
                "Authorization": `Bearer ${currentUserToken}`
            },
            body: JSON.stringify({ title, address, pricePerMonth, description, isAvailable: true })
        });

        if (response.ok) {
            alert("Property uploaded directly to live feed!");
            document.getElementById("property-form").reset();
            fetchProperties();
            navigateTo("browse");
        } else {
            alert("Failed to save property. Ensure your security session is active.");
        }
    } catch (error) {
        alert("Error sending property data to API.");
    }
});

// Setup links to handle switching pages cleanly
window.onload = () => {
    document.querySelector('a[href="#browse"]').addEventListener('click', (e) => { e.preventDefault(); navigateTo('browse'); });
    document.querySelector('a[href="#auth-section"]').addEventListener('click', (e) => { e.preventDefault(); navigateTo('auth-section'); });
    document.getElementById("nav-dash").addEventListener('click', (e) => { e.preventDefault(); navigateTo('dashboard'); });
    
    // Initial data load
    fetchProperties();
    navigateTo("browse"); // Start by showing available houses
};