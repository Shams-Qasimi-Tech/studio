
export type UserRole = 
  | 'admin' 
  | 'doctor' 
  | 'receptionist' 
  | 'nurse' 
  | 'pharmacist' 
  | 'lab-technician' 
  | 'accountant'
  | 'patient';

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar?: string;
}

export const ROLES: Record<string, UserRole> = {
  ADMIN: 'admin',
  DOCTOR: 'doctor',
  RECEPTIONIST: 'receptionist',
  NURSE: 'nurse',
  PHARMACIST: 'pharmacist',
  LAB_TECH: 'lab-technician',
  ACCOUNTANT: 'accountant',
  PATIENT: 'patient',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  'admin': 'Administrator',
  'doctor': 'Doctor',
  'receptionist': 'Receptionist',
  'nurse': 'Nurse',
  'pharmacist': 'Pharmacist',
  'lab-technician': 'Lab Technician',
  'accountant': 'Accountant',
  'patient': 'Patient',
};

export const DOCTOR_SPECIALIZATIONS = [
  'General Medicine',
  'Pediatrics',
  'Cardiology',
  'Dermatology',
  'Orthopedics',
  'Neurology',
  'Ophthalmology',
  'Psychiatry',
];

export const APPOINTMENT_STATUS = [
  'pending',
  'confirmed',
  'completed',
  'cancelled',
];
