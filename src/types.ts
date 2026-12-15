// Shape returned by GET /api/v1/assets/code/:deviceCode (empty fields are omitted).
export interface PublicAsset {
  deviceCode: string;
  name?: string;
  company?: string;
  assetType: string;
  assignedTo?: string;
  employeeId?: string;
  position?: string;
  department?: string;
  category?: string;
  brand?: string;
  model?: string;
  serialNumber?: string;
  specifications?: string;
  status?: string;
  location?: string;
  purchaseDate?: string;
  warrantyExpiry?: string;
  notes?: string;
}
