'use strict';

const Homey = require('homey');

module.exports = class LightDevice extends Homey.Device {

  async onInit() {
    this.log('Light device initialized:', this.getName());

    const { id: devId } = this.getData();
    const { password, parentId } = this.getStore();

    // Make sure the shared MQTT client knows how to route commands for this
    // device even if the app-level device list fetch hasn't included it yet
    // (e.g. device object created before a full refreshDeviceRegistry()).
    this.homey.app.mqtt.deviceGatewayMap.set(devId, parentId);
    this.homey.app.mqtt.devicePasswordMap.set(devId, password);

    this._unregisterAttrListener = this.homey.app.onAttrUpdate(async (updatedDevId, attr) => {
      if (updatedDevId !== devId) return;
      if ('OnOff' in attr) {
        await this.setCapabilityValue('onoff', attr.OnOff === 1).catch(this.error);
      }
      if ('Dimming' in attr) {
        await this.setCapabilityValue('dim', attr.Dimming / 100).catch(this.error);
      }
    });

    if (this.hasCapability('onoff')) {
      this.registerCapabilityListener('onoff', async (value) => {
        this.homey.app.mqtt.setAttr(devId, { OnOff: value ? 1 : 0 });
      });
    }

    if (this.hasCapability('dim')) {
      this.registerCapabilityListener('dim', async (value) => {
        this.homey.app.mqtt.setAttr(devId, { Dimming: value*100 });
      });
    }
  }

  async onAdded() {
    this.log('Light device has been added:', this.getName());
    // Make sure the new device's routing info is available immediately,
    // in case it was paired after the app's last device-list refresh.
    await this.homey.app.refreshDeviceRegistry().catch(this.error);
  }

  async onSettings({ oldSettings, newSettings, changedKeys }) {
    this.log('Light device settings were changed:', changedKeys);
  }

  async onRenamed(name) {
    this.log('Light device was renamed to:', name);
  }

  async onDeleted() {
    this.log('Light device has been deleted:', this.getName());
    this._unregisterAttrListener?.();
    const { id: devId } = this.getData();
    this.homey.app.mqtt.deviceGatewayMap.delete(devId);
    this.homey.app.mqtt.devicePasswordMap.delete(devId);
  }

};