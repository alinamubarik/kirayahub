export const COLORS = {
  primary: '#1a7a4a',
  primaryLight: '#e8f5e9',
  primaryDark: '#0f5c34',
  white: '#ffffff',
  background: '#f5f6fa',
  card: '#ffffff',
  text: '#1a1a1a',
  textMuted: '#888888',
  textLight: '#aaaaaa',
  border: '#e8e8e8',
  danger: '#c62828',
  dangerLight: '#fce4ec',
  warning: '#e65100',
  warningLight: '#fff8e1',
  success: '#2e7d32',
  successLight: '#e8f5e9',
  partial: '#e65100',
  partialLight: '#fff3e0',
};

export const FONTS = {
  regular: { fontFamily: 'System', fontWeight: '400' },
  medium: { fontFamily: 'System', fontWeight: '500' },
  bold: { fontFamily: 'System', fontWeight: '700' },
};

export const statusColor = (status) => {
  switch (status) {
    case 'Paid': return { bg: COLORS.successLight, text: COLORS.success };
    case 'Unpaid': return { bg: COLORS.dangerLight, text: COLORS.danger };
    case 'Partial': return { bg: COLORS.partialLight, text: COLORS.partial };
    case 'Occupied': return { bg: COLORS.successLight, text: COLORS.success };
    case 'Vacant': return { bg: '#f3f3f3', text: '#666' };
    default: return { bg: '#f3f3f3', text: '#666' };
  }
};

export const statusEmoji = (status) => {
  switch (status) {
    case 'Paid': return '🟢';
    case 'Unpaid': return '🔴';
    case 'Partial': return '🟡';
    default: return '';
  }
};

export const formatCurrency = (amount) =>
  `Rs ${Number(amount || 0).toLocaleString('en-PK')}`;

export const formatMonth = (monthStr) => {
  if (!monthStr) return '';
  const [year, month] = monthStr.split('-');
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${months[parseInt(month) - 1]} ${year}`;
};
