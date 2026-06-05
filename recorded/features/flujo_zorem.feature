# Generado por Electron Visual Recorder
# Fecha: 5/6/2026, 15:53:19
# Locators: ./recorded/locators/recorded.locators

Feature: Flujo zorem

  Scenario: Escenario zorem
    Given el usuario navega a "https://www.saucedemo.com/"
    When el usuario escribe "standard_user" en "{input_user_name}"
    And el usuario escribe "secret_sauce" en "{input_password}"
    And el usuario hace click en "{input_login_button}"
