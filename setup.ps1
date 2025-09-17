# CareerConnect Backend Setup Script for Windows
# Run this script in PowerShell to set up the development environment

Write-Host "🚀 CareerConnect Backend Setup" -ForegroundColor Green
Write-Host "==============================" -ForegroundColor Green
Write-Host ""

# Check if Node.js is installed
try {
    $nodeVersion = node --version
    Write-Host "✅ Node.js version: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Node.js is not installed. Please install Node.js first." -ForegroundColor Red
    exit 1
}

# Check npm version
try {
    $npmVersion = npm --version
    Write-Host "✅ npm version: $npmVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ npm is not available." -ForegroundColor Red
    exit 1
}

# Check if PostgreSQL is installed
try {
    psql --version | Out-Null
    Write-Host "✅ PostgreSQL is installed" -ForegroundColor Green
} catch {
    Write-Host "⚠️  PostgreSQL is not detected. Please make sure PostgreSQL is installed." -ForegroundColor Yellow
}

Write-Host ""

# Install dependencies
Write-Host "📦 Installing dependencies..." -ForegroundColor Cyan
npm install

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Dependencies installed successfully" -ForegroundColor Green
} else {
    Write-Host "❌ Failed to install dependencies" -ForegroundColor Red
    exit 1
}

# Copy environment file
if (!(Test-Path ".env")) {
    Write-Host "📝 Creating .env file..." -ForegroundColor Cyan
    Copy-Item ".env.example" ".env"
    Write-Host "⚠️  Please update the .env file with your database credentials!" -ForegroundColor Yellow
} else {
    Write-Host "✅ .env file already exists" -ForegroundColor Green
}

Write-Host ""
Write-Host "🎉 Setup completed!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Set up PostgreSQL database:" -ForegroundColor White
Write-Host "   createdb career_connect" -ForegroundColor Gray
Write-Host "   psql -d career_connect -f database/schema.sql" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Update .env file with your database credentials" -ForegroundColor White
Write-Host ""
Write-Host "3. Start the development server:" -ForegroundColor White
Write-Host "   npm run dev" -ForegroundColor Gray
Write-Host ""
Write-Host "4. Test the API:" -ForegroundColor White
Write-Host "   Invoke-WebRequest http://localhost:5000/health" -ForegroundColor Gray
Write-Host ""
Write-Host "Happy coding! 🚀" -ForegroundColor Green