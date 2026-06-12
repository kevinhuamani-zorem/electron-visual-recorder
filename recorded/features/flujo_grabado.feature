# Generado por Electron Visual Recorder (Enlazar)
# Fecha: 9/6/2026, 11:28:25
# Locators: ./recorded/locators/recorded.locators

Feature: Flujo grabado

  Scenario: Escenario grabado
    Given el usuario navega a "https://www.saucedemo.com/"
    Given el usuario se logea en saucedemo
    When el usuario seleccion 3 productos
    And el usuario se dirige al carrito de compras
    And hace checkout
