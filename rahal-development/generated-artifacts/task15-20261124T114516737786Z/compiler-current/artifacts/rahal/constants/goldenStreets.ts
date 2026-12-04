export type Coordinates = { latitude: number; longitude: number };

export type GoldenStreet = {
  id: string;
  city: string;
  street_name: string;
  description: string;
  type: 'CRUISING_STREET';
  coordinates: Coordinates[];
  markerLocation: Coordinates;
};

export const GOLDEN_STREETS: GoldenStreet[] = [
  {
    id: "riyadh_anas",
    city: "الرياض",
    street_name: "طريق أنس بن مالك (تجمعات Drive-thru)",
    description: "أشهر مقاهي السيارات وتجمعات الدراجين شمال الرياض",
    type: "CRUISING_STREET",
    coordinates: [
      { latitude: 24.8250, longitude: 46.6150 },
      { latitude: 24.8235, longitude: 46.6200 },
      { latitude: 24.8200, longitude: 46.6350 },
      { latitude: 24.8180, longitude: 46.6450 }
    ],
    markerLocation: { latitude: 24.8250, longitude: 46.6150 }
  },
  {
    id: "riyadh_tahlia",
    city: "الرياض",
    street_name: "شارع التحلية",
    description: "استعراضات ومقاهي فاخرة",
    type: "CRUISING_STREET",
    coordinates: [
      { latitude: 24.6980, longitude: 46.6850 },
      { latitude: 24.6995, longitude: 46.6950 },
      { latitude: 24.7010, longitude: 46.7050 }
    ],
    markerLocation: { latitude: 24.7010, longitude: 46.7050 }
  },
  {
    id: "riyadh_turki_first",
    city: "الرياض",
    street_name: "طريق تركي الأول",
    description: "مسار حضري شمال غرب الرياض",
    type: "CRUISING_STREET",
    coordinates: [
      { latitude: 24.8234, longitude: 46.6024 },
      { latitude: 24.8330, longitude: 46.5968 },
      { latitude: 24.8431, longitude: 46.5912 }
    ],
    markerLocation: { latitude: 24.8234, longitude: 46.6024 }
  },
  {
    id: "jeddah_corniche",
    city: "جدة",
    street_name: "الكورنيش الشمالي",
    description: "مسيرات الدراجين البحرية ونقاط التجمع",
    type: "CRUISING_STREET",
    coordinates: [
      { latitude: 21.6200, longitude: 39.1000 },
      { latitude: 21.6150, longitude: 39.1020 },
      { latitude: 21.6050, longitude: 39.1050 },
      { latitude: 21.5800, longitude: 39.1100 }
    ],
    markerLocation: { latitude: 21.6200, longitude: 39.1000 }
  },
  {
    id: "khobar_turki",
    city: "الخبر",
    street_name: "طريق الأمير تركي",
    description: "واجهة الخبر وتجمعات الشرقية المسائية",
    type: "CRUISING_STREET",
    coordinates: [
      { latitude: 26.3000, longitude: 50.2000 },
      { latitude: 26.2850, longitude: 50.2075 },
      { latitude: 26.2700, longitude: 50.2150 }
    ],
    markerLocation: { latitude: 26.3000, longitude: 50.2000 }
  },
  {
    id: "dammam_corniche",
    city: "الدمام",
    street_name: "كورنيش الدمام",
    description: "مسار الواجهة البحرية في الدمام",
    type: "CRUISING_STREET",
    coordinates: [
      { latitude: 26.3400, longitude: 50.2100 },
      { latitude: 26.3250, longitude: 50.2150 },
      { latitude: 26.3100, longitude: 50.2200 }
    ],
    markerLocation: { latitude: 26.3400, longitude: 50.2100 }
  },
  {
    id: "jeddah_king_abdulaziz",
    city: "جدة",
    street_name: "طريق الملك عبدالعزيز",
    description: "محور رئيسي لتجمعات ومسارات جدة",
    type: "CRUISING_STREET",
    coordinates: [
      { latitude: 21.5500, longitude: 39.1500 },
      { latitude: 21.5350, longitude: 39.1600 },
      { latitude: 21.5200, longitude: 39.1700 }
    ],
    markerLocation: { latitude: 21.5500, longitude: 39.1500 }
  },
  {
    id: "taif_al_hada",
    city: "الطائف",
    street_name: "طريق الهدا",
    description: "مسار جبلي متعرج بين الطائف والهدا",
    type: "CRUISING_STREET",
    coordinates: [
      { latitude: 21.3500, longitude: 40.2800 },
      { latitude: 21.3350, longitude: 40.2650 },
      { latitude: 21.3200, longitude: 40.2500 }
    ],
    markerLocation: { latitude: 21.3500, longitude: 40.2800 }
  },
  {
    id: "abha_al_soudah",
    city: "أبها",
    street_name: "طريق السودة",
    description: "مسار جبلي نحو مرتفعات السودة",
    type: "CRUISING_STREET",
    coordinates: [
      { latitude: 18.2100, longitude: 42.5000 },
      { latitude: 18.1950, longitude: 42.4900 },
      { latitude: 18.1800, longitude: 42.4800 }
    ],
    markerLocation: { latitude: 18.2100, longitude: 42.5000 }
  }
];