# Deploy to both Vercel projects
Write-Host "Deploying to client (client-nu-pearl.vercel.app)..."
Set-Location "C:\Users\DELL\StarTalk\client"
npx vercel --prod

Write-Host "Deploying to startalk (startalk-nine.vercel.app)..."
Set-Location "C:\Users\DELL\StarTalk"
npx vercel --prod

Set-Location "C:\Users\DELL\StarTalk\client"
Write-Host "Done. Both projects updated."
