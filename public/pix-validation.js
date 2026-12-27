export function pixKeyError(type, value) {
  const key = String(value).trim();
  if (type === 'CPF' || type === 'CNPJ') {
    const digits = key.replace(/\D/g, '');
    const size = type === 'CPF' ? 11 : 14;
    if (digits.length !== size || !/^[\d.\-/\s]+$/.test(key) || /^(\d)\1+$/.test(digits)) return `${type} inválido. Confira os dígitos.`;
    if (type === 'CPF') {
      for (let length = 9; length <= 10; length++) {
        const sum = [...digits.slice(0, length)].reduce((total, digit, index) => total + Number(digit) * (length + 1 - index), 0);
        const check = (sum * 10) % 11;
        if (Number(digits[length]) !== (check === 10 ? 0 : check)) return 'CPF inválido. Confira os dígitos.';
      }
    } else {
      for (let length = 12; length <= 13; length++) {
        const weights = length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
        const sum = [...digits.slice(0, length)].reduce((total, digit, index) => total + Number(digit) * weights[index], 0);
        const remainder = sum % 11;
        if (Number(digits[length]) !== (remainder < 2 ? 0 : 11 - remainder)) return 'CNPJ inválido. Confira os dígitos.';
      }
    }
  }
  if (type === 'E-mail') {
    const parts = key.split('@');
    if (parts.length !== 2 || !parts[0] || parts[0].startsWith('.') || parts[0].endsWith('.') || parts[0].includes('..') ||
      !/^[^\s@]+$/.test(parts[0]) || !/^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(parts[1]) ||
      parts[1].split('.').some((label) => label.startsWith('-') || label.endsWith('-'))) return 'E-mail inválido. Confira o endereço.';
  }
  if (type === 'Celular') {
    const digits = key.replace(/\D/g, '');
    const national = digits.startsWith('55') && digits.length === 13 ? digits.slice(2) : digits;
    if (!/^[+\d\s().-]+$/.test(key) || !/^[1-9][0-9]9[0-9]{8}$/.test(national))
      return 'Celular inválido. Informe DDD e número, com ou sem +55.';
  }
  if (type === 'Aleatória' && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key))
    return 'Chave aleatória inválida. Use o código no formato 8-4-4-4-12.';
  return '';
}
