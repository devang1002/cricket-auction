export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
};

export const isValidPhone = (phone: string): boolean => {
  const phoneRegex = /^[0-9+() -]{7,15}$/;
  return phoneRegex.test(phone.trim());
};

export const isNotEmpty = (value: string | number | null | undefined): boolean => {
  if (value === null || value === undefined) return false;
  return value.toString().trim().length > 0;
};

export const validatePassword = (
  password: string
): { isValid: boolean; message?: string } => {
  if (!password || password.length < 6) {
    return { isValid: false, message: 'Password must be at least 6 characters long' };
  }
  return { isValid: true };
};
