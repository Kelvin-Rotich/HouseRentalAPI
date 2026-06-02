using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using HouseRentalAPI.Data;

var builder = WebApplication.CreateBuilder(args);

// 1. Add CORS services right at the top
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAllFrontend",
        policy => policy.AllowAnyOrigin()
                        .AllowAnyMethod()
                        .AllowAnyHeader());
});

builder.Services.AddDbContext<RentalDbContext>(options =>
    options.UseInMemoryDatabase("RentalSystemMemoryDb"));

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// [ ... Keep your existing JWT registration code here ... ]

var app = builder.Build();

// 2. Enable the CORS policy right before Authentication/Authorization middlewares
app.UseCors("AllowAllFrontend");

app.UseSwagger();
app.UseSwaggerUI();

app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();