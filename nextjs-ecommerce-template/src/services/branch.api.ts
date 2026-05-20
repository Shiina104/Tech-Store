import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export type Branch = {
  id: number;
  name: string;
  address: string;
  phone: string;
  email: string | null;
  opening_hours: string | null;
};

export type ContactPayload = {
  branch_id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
};

/** Public — no auth token needed */
export const fetchPublicBranches = async (): Promise<Branch[]> => {
  const res = await axios.get(`${API_URL}/branches/public/`);
  return res.data;
};

export const sendContactMessage = async (payload: ContactPayload): Promise<void> => {
  await axios.post(`${API_URL}/contact/`, payload);
};
