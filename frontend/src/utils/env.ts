// The only module that reads import.meta.env: tests replace it (Jest cannot parse import.meta).

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`${name} is missing (see frontend/.env.example)`);
  }
  return value;
}

export const env = {
  apiUrl: required('VITE_API_URL', import.meta.env.VITE_API_URL),
};
