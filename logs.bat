@echo off
SET IP=54.197.194.51
SET KEY="C:\Users\ivo.cardozo\Downloads\bank-notifier.pem"
SET USER=ubuntu

echo ==========================================
echo Streaming logs from %USER%@%IP%...
echo Press Ctrl + C to stop
echo ==========================================

ssh -t -i %KEY% -o StrictHostKeyChecking=no %USER%@%IP% "pm2 logs --lines 50"
pause
