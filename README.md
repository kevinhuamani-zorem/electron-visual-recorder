# Electron Visual Recorder

Herramienta de grabacion visual de pruebas automatizadas web. Permite grabar flujos de usuario directamente desde el navegador sin escribir codigo, generando casos de prueba en formato Gherkin y archivos de locators listos para ejecutarse.

---

## Como funciona

    MODO 1 - GRABACION
    Abre Chrome + Panel Electron → Usuario inspecciona elementos →
    Se captura XPath/CSS automaticamente → Se generan .feature y .locators

    MODO 2 - EJECUCION
    Lee el .feature generado → Resuelve variables del .locators →
    Ejecuta con Cucumber + Selenium → Genera reporte HTML

---

## Pre-requisitos

    Node.js 18+
    Verificar : node --version
    Descargar : https://nodejs.org

    npm 9+
    Verificar : npm --version

    Google Chrome instalado
    ChromeDriver se descarga automaticamente via selenium-webdriver

---

## Instalacion

    cd electron-visual-recorder
    npm install

---

## Ejecucion

    npm start

Se abriran dos ventanas:
- Google Chrome controlado por Selenium
- Panel de control Electron

## Acciones disponibles

    NAVEGAR          Navegar a una URL
    CLICK            Click en un elemento
    ESCRIBIR         Escribir texto en un campo
    LIMPIAR          Limpiar el contenido de un campo
    SELECCIONAR      Seleccionar opcion de un dropdown
    VERIFICAR_TEXTO  Verificar texto en un elemento
    VERIFICAR_EXISTE Verificar que un elemento es visible
    VERIFICAR_NO_EXISTE Verificar que un elemento no existe
    ESPERAR          Esperar N segundos
    SCREENSHOT       Tomar captura de pantalla

---

## Archivos generados

    recorded/features/<nombre>.feature    Escenario Gherkin
    recorded/locators/recorded.locators   Variables de selectores

    Formato .locators:
    nombre_variable:@:selector
    btn_login:@://*[@id="login-button"]
    input_user:@://*[@id="user-name"]

    Formato .feature:
    Feature: Login SauceDemo
      Scenario: Login exitoso
        Given el usuario navega a "https://www.saucedemo.com"
        When el usuario escribe "standard_user" en "{input_user_name}"
        When el usuario hace click en "{btn_login_button}"
        Then el usuario verifica el texto "Products" en "{span_title}"

---

## Ejecutar casos grabados

    npm test

    El reporte HTML se genera en:
    recorded/reports/report.html

---

## Estructura del proyecto

    electron-visual-recorder/
    package.json
    tsconfig.json
    README.md
    src/
      main.ts              Proceso principal Electron + IPC handlers
      preload.ts           Bridge contextBridge entre UI y Node
      driverManager.ts     Maneja Chrome con Selenium WebDriver
      xpathInspector.ts    Captura XPath via JS injection
      selectorVerifier.ts  Verifica y resalta selectores en Chrome
      stepExecutor.ts      Ejecuta cada step en el browser
      locatorManager.ts    Lee y escribe el archivo .locators
      featureGenerator.ts  Genera el archivo .feature
      models.ts            Tipos e interfaces TypeScript
    renderer/
      index.html           Panel visual
      app.js               Logica del panel
      css/
        style.css          Estilos del panel
    features/
      step_definitions/
        steps.ts           Step definitions para Cucumber
    recorded/
      features/            Features generados aqui
      locators/            Locators generados aqui
      reports/             Reportes de ejecucion

---

## Tecnologias

    Electron       28+
    TypeScript     5+
    Selenium       4.18+
    Cucumber       10+
    Node.js        18+

---

## Scripts disponibles

    npm start          Iniciar el grabador
    npm run build      Compilar TypeScript
    npm test           Ejecutar casos grabados con Cucumber
    npx cypress run    Ejecutar casos grabados con Cypress 

