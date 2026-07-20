import { Injectable } from '@angular/core';
import { Storage } from '@ionic/storage-angular';

@Injectable({
  providedIn: 'root'
})
export class StorageService {
  private _storage: Storage | null = null;
  private _initPromise: Promise<void> | null = null;
  private _memoryFallback = new Map<string, any>();

  constructor(private storage: Storage) {
    this._initPromise = this.init();
  }

  async init(): Promise<void> {
    try {
      if (!this._storage) {
        const storage = await this.storage.create();
        this._storage = storage;
      }
    } catch (e) {
      console.warn('Native Storage failed, using memory fallback', e);
    }
  }

  public async set(key: string, value: any) {
    try {
      await this._initPromise;
      if (this._storage) {
        await this._storage.set(key, value);
      }
    } catch (e) {}
    this._memoryFallback.set(key, value);
  }

  public async get(key: string) {
    try {
      await this._initPromise;
      if (this._storage) {
        const val = await this._storage.get(key);
        if (val !== null && val !== undefined) return val;
      }
    } catch (e) {}
    return this._memoryFallback.get(key);
  }

  public async remove(key: string) {
    try {
      await this._initPromise;
      if (this._storage) {
        await this._storage.remove(key);
      }
    } catch (e) {}
    this._memoryFallback.delete(key);
  }

  public async clear() {
    try {
      await this._initPromise;
      if (this._storage) {
        await this._storage.clear();
      }
    } catch (e) {}
    this._memoryFallback.clear();
  }
}
