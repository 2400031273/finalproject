@echo off
for %%p in (java.exe) do taskkill /F /IM %%p >nul 2>&1
echo Java processes stopped. If other Java applications are running, restart them as needed.
pause
