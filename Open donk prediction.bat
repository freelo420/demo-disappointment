@echo off
cd /d "%~dp0omar\web"
echo Preparing Cache and donk's round 12 POV. Please allow a minute for the map to load.
python launch.py --remote-clock
if errorlevel 1 pause
