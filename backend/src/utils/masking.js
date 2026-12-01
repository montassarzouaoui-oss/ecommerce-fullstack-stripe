// The back office of this demonstration is open to anyone who finds it: the personal
// details of customers are only shown in part.

/** "amina@example.com" -> "am•••@example.com" */
function maskEmail(email = '') {
  const [local, domain] = email.split('@');
  if (!domain) return '•••';
  return `${local.slice(0, Math.min(2, local.length - 1))}•••@${domain}`;
}

/** "+216 20 123 456" -> "••• 456" */
const maskPhone = (phone = '') => `••• ${phone.replace(/\D/g, '').slice(-3)}`;

/** "Amina Ben Ali" -> "Amina B." */
function shortName(name = '') {
  const [first, ...others] = name.trim().split(/\s+/);
  return others.length > 0 ? `${first} ${others[0][0].toUpperCase()}.` : first;
}

/** What the back office shows of an order's customer: no street address. */
const maskCustomer = (customer) =>
  customer && {
    name: shortName(customer.fullName),
    email: maskEmail(customer.email),
    phone: maskPhone(customer.phone),
    city: customer.city,
    country: customer.country,
  };

module.exports = { maskEmail, maskPhone, shortName, maskCustomer };
