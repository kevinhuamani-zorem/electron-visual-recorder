# Generado por Electron Visual Recorder
# Fecha: 15/6/2026, 10:38:59
# Locators: ./recorded/locators/flujo_grabadotesting.locators

Feature: Flujo grabado

  Scenario: Escenario grabado
    Given el usuario navega a "https://www.saucedemo.com/"
    When el usuario hace click en "{div_login_container}"
    And el usuario escribe "standard_user" en "{input_user_name}"
    And el usuario escribe "secret_sauce" en "{input_password}"
    And el usuario hace click en "{input_login_button}"
    And el usuario hace click en "{button_add_to_cart_sauce_labs_backpack}"
    And el usuario hace click en "{span_shopping_cart_badge}"
    And el usuario hace click en "{button_checkout}"
    And el usuario escribe "jose" en "{input_first_name}"
    And el usuario escribe "luis" en "{input_last_name}"
    And el usuario escribe "123123" en "{input_postal_code}"
    And el usuario hace click en "{input_continue}"
    And el usuario hace click en "{button_finish}"
    And el usuario hace click en "{button_back_to_products}"
