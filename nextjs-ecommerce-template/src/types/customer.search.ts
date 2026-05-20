import type { Customer } from "@/services/user.api";

export type CustomerSearchInputProps = {
  onSelect: (c: Customer) => void;
  initialName?: string;
};