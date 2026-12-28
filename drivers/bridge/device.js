'use strict';

const Homey = require('homey');

module.exports = class BridgeDevice extends Homey.Device {

  async onInit() {
    this.log('Bridge device initialized:', this.getName());

    const { id: devId } = this.getData();
    const { password, parentId } = this.getStore();

    this.homey.app.mqtt.deviceGatewayMap.set(devId, parentId);
    this.homey.app.mqtt.devicePasswordMap.set(devId, password);

    this._unregisterAttrListener = this.homey.app.onAttrUpdate(async (updatedDevId, attr) => {
      if (updatedDevId !== devId) return;
      if ('networkRssi' in attr) {
        await this.setCapabilityValue('measure_signal_strength', attr.networkRssi).catch(this.error);
      }
    });
  }

  async onAdded() {
    this.log('Bridge device has been added:', this.getName());
    await this.homey.app.refreshDeviceRegistry().catch(this.error);
  }

  async onSettings({ oldSettings, newSettings, changedKeys }) {
    this.log('Bridge device settings were changed:', changedKeys);
  }

  async onRenamed(name) {
    this.log('Bridge device was renamed to:', name);
  }

  async onDeleted() {
    this.log('Bridge device has been deleted:', this.getName());
    this._unregisterAttrListener?.();
    const { id: devId } = this.getData();
    this.homey.app.mqtt.deviceGatewayMap.delete(devId);
    this.homey.app.mqtt.devicePasswordMap.delete(devId);
  }

};