# Brink Home

Ventilation Brink: control and monitor your Brink ventilation unit through the Brink Home cloud.

## Installation

In Gladys, open **Integrations**, then the external integrations store. Search for **Brink Home** and click **Install**. Wait for the container to start.

## Configuration

Enter the username and password of your Brink Home account (the one of the Brink Home app or brink-home.com). The refresh interval is 120 seconds by default (60 minimum). Use **Test the connection** to check the account. The integration works through the cloud (www.brink-home.com): internet access is required.

## Usage

Each unit of the account shows up as a device, identified by its serial number. Controls: ventilation level (0 to 3) and mode (automatic, manual, holiday, party, night); setting a level first switches the unit to manual. Sensors, published when the unit reports them: fresh, supply and exhaust air temperature, humidity, CO2, air flows and days since the filter reset. The connection status shows a distinct message for a wrong password.

## Scenes and dashboards

**Triggers:** filter needs replacing, alert raised, gateway offline (fired on the change, never again at restart). **Actions:** set the ventilation level, set the operating mode, refresh the data. **Widget:** _Ventilation status_ shows gateway, level, mode, filter and alerts, with level buttons.

## Limits

The Brink Home API is not documented: it was written from the community Home Assistant integration and has not been tested against a real account yet. Please report any problem.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-brink-home/issues).
