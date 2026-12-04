/** Ephemeral preview data. This module intentionally has no IO dependencies. */
export type GuestMotorcycleInput = {
  manufacturer: string;
  model: string;
  year: string;
  engineSize?: string;
  nickname?: string;
  mileage?: number;
  color?: string;
  description?: string;
  vin?: string;
  plateNumber?: string;
};
export type GuestMotorcycle = GuestMotorcycleInput & { id: string };
export type GuestSession = { enteredAt: number };
export type GuestSnapshot = { session: GuestSession | null; motorcycles: GuestMotorcycle[] };

export class GuestMotorcycleStore {
  private session: GuestSession | null = null;
  private motorcycles: GuestMotorcycle[] = [];
  private sequence = 0;

  async getSnapshot(): Promise<GuestSnapshot> {
    return { session: this.session && { ...this.session }, motorcycles: this.motorcycles.map(item => ({ ...item })) };
  }
  async enterGuest(): Promise<GuestSnapshot> {
    if (!this.session) this.session = { enteredAt: Date.now() };
    return this.getSnapshot();
  }
  async exitGuest(): Promise<void> {
    this.session = null;
    this.motorcycles = [];
  }
  private requireSession() {
    if (!this.session) throw new Error('ابدأ وضع الضيف أولاً.');
  }
  async listMotorcycles() {
    this.requireSession();
    return (await this.getSnapshot()).motorcycles;
  }
  async createMotorcycle(input: GuestMotorcycleInput): Promise<GuestMotorcycle> {
    this.requireSession();
    if (!input.manufacturer || !input.model || !/^\d{4}$/.test(input.year)) throw new Error('اختر بيانات الدراجة.');
    const motorcycle = { ...input, id: `guest-session-${++this.sequence}` };
    this.motorcycles = [...this.motorcycles, motorcycle];
    return { ...motorcycle };
  }
  async updateMotorcycle(id: string, changes: Partial<GuestMotorcycleInput>): Promise<GuestMotorcycle> {
    this.requireSession();
    const current = this.motorcycles.find(item => item.id === id);
    if (!current) throw new Error('الدراجة غير موجودة.');
    const updated = { ...current, ...changes, id };
    this.motorcycles = this.motorcycles.map(item => item.id === id ? updated : item);
    return { ...updated };
  }
  async deleteMotorcycle(id: string): Promise<void> {
    this.requireSession();
    this.motorcycles = this.motorcycles.filter(item => item.id !== id);
  }
}