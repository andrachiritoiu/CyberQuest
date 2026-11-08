@echo off
rem Porneste agentul CyberQuest. Foloseste %JAVA_HOME%\bin\java.exe daca JAVA_HOME e setat,
rem altfel java din PATH (pe Windows, java nu e mereu in PATH dupa instalarea JDK).
setlocal
set "JAVA_EXE=java"
if defined JAVA_HOME if exist "%JAVA_HOME%\bin\java.exe" set "JAVA_EXE=%JAVA_HOME%\bin\java.exe"
"%JAVA_EXE%" -jar "%~dp0cyberquest-agent.jar" %*
exit /b %ERRORLEVEL%
