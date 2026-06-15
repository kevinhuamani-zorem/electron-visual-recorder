# Generado por Electron Visual Recorder
# Fecha: 15/6/2026, 10:42:33
# Locators: ./recorded/locators/flujo_grabadoflujonuevo.locators

Feature: Flujo grabado

  Scenario Outline: Escenario grabado
    Given el usuario navega a "<url_1>"
    When el usuario hace click en "{div_login_container}"
    And el usuario escribe "<valor_input_user_name>" en "{input_user_name}"
    And el usuario escribe "<valor_input_password>" en "{input_password}"
    And el usuario hace click en "{input_login_button}"
    And el usuario hace click en "{button_add_to_cart_sauce_labs_backpack}"
    And el usuario hace click en "{span_shopping_cart_badge}"
    And el usuario hace click en "{button_checkout}"
    And el usuario escribe "<valor_input_first_name>" en "{input_first_name}"
    And el usuario escribe "<valor_input_last_name>" en "{input_last_name}"
    And el usuario escribe "<valor_input_postal_code>" en "{input_postal_code}"
    And el usuario hace click en "{input_continue}"
    And el usuario hace click en "{button_finish}"
    And el usuario hace click en "{button_back_to_products}"

    Examples:
      | url_1                      | valor_input_user_name | valor_input_password | valor_input_first_name | valor_input_last_name | valor_input_postal_code |
      | https://www.saucedemo.com/ | standard_user         | secret_sauce         | jose                   | luis                  | 1231231                 |
