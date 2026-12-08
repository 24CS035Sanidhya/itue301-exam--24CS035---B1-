import { EventEmitter } from 'node:events';

class ParcelEventEmitter extends EventEmitter {}

const parcelEvents = new ParcelEventEmitter();

export default parcelEvents;
