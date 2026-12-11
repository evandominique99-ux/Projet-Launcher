@echo off
rem Lance le serveur d'authentification et le site SparnaCraft sur ce PC (http://localhost:8080).
rem Laisse cette fenetre ouverte : fermer la fenetre arrete le serveur.
cd /d "%~dp0"
title Serveur SparnaCraft
set NOM_SERVEUR=SparnaCraft

rem --- A remplir quand tu les as (enleve "rem " devant la ligne) : voir LISEZMOI.md ---
rem set GOOGLE_ID=
rem set GOOGLE_SECRET=
rem set DISCORD_ID=
rem set DISCORD_SECRET=
rem set MICROSOFT_ID=
rem set MICROSOFT_SECRET=
rem set NOTION_TOKEN=
rem set NOTION_BASE=41fe3e588be38104aaa9e94144369085
rem set NOTION_COSMETIQUES=41f3f8c985178142a484ef4f47c00d1b
rem set URL_CARTE=
rem set URL_DISCORD=

where node >nul 2>nul || (echo Node.js n'est pas installe : https://nodejs.org & pause & exit /b 1)
node serveur.js
pause
