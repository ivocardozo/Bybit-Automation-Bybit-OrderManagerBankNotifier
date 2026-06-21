@echo off
SET IP=54.197.194.51
SET KEY="C:\Users\ivo.cardozo\Downloads\bank-notifier.pem"
SET USER=ubuntu

echo ==========================================
echo Deploying to %USER%@%IP%
echo Using Key: %KEY%
echo ==========================================

echo [1/2] Copying files to server...
scp -i %KEY% -o StrictHostKeyChecking=no -r package.json package-lock.json index.js db.js ecosystem.config.js setup.sh public %USER%@%IP%:~/
IF %ERRORLEVEL% NEQ 0 (
    echo [ERROR] SCP failed. verify your Key path and IP address.
    pause
    exit /b %ERRORLEVEL%
)

echo [2/2] Running setup script on server...
ssh -i %KEY% -o StrictHostKeyChecking=no %USER%@%IP% "chmod +x setup.sh && ./setup.sh"
IF %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Remote command failed.
    pause
    exit /b %ERRORLEVEL%
)

echo ==========================================
echo Deployment Complete!
echo You can access your app at http://%IP%:3000
echo ==========================================
pause
