import { format } from 'date-fns';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const escapeHtml = (unsafe: string): string => {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};

interface ExpenseData {
  id: string;
  amount: number;
  category: string;
  description: string | null;
  expense_date: string;
}

export const exportToCSV = (expenses: ExpenseData[], monthLabel: string) => {
  const headers = ['Date', 'Category', 'Description', 'Amount (₹)'];
  const rows = expenses.map(exp => [
    format(new Date(exp.expense_date), 'dd/MM/yyyy'),
    exp.category.charAt(0).toUpperCase() + exp.category.slice(1),
    exp.description || '-',
    exp.amount.toString()
  ]);

  const totalAmount = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  rows.push(['', '', 'Total', totalAmount.toString()]);

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', `expenses-${monthLabel.replace(' ', '-').toLowerCase()}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const exportToPDF = async (expenses: ExpenseData[], monthLabel: string) => {
  const totalAmount = expenses.reduce((sum, exp) => sum + exp.amount, 0);

  // Create a temporary container for rendering
  const container = document.createElement('div');
  container.style.position = 'absolute';
  container.style.left = '-9999px';
  container.style.top = '0';
  container.style.width = '800px';
  container.style.padding = '40px';
  container.style.backgroundColor = '#ffffff';
  container.style.color = '#222222';
  container.style.fontFamily = 'Arial, sans-serif';

  container.innerHTML = `
    <div style="text-align: center; margin-bottom: 30px;">
      <h1 style="color: #333333; font-size: 28px; margin: 0 0 8px 0;">Lifesync Expense Report</h1>
      <h2 style="color: #666666; font-size: 20px; margin: 0; font-weight: normal;">${monthLabel}</h2>
    </div>
    <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
      <thead>
        <tr>
          <th style="border: 1px solid #ddd; padding: 12px; text-align: left; background-color: #7c3aed; color: #ffffff;">Date</th>
          <th style="border: 1px solid #ddd; padding: 12px; text-align: left; background-color: #7c3aed; color: #ffffff;">Category</th>
          <th style="border: 1px solid #ddd; padding: 12px; text-align: left; background-color: #7c3aed; color: #ffffff;">Description</th>
          <th style="border: 1px solid #ddd; padding: 12px; text-align: right; background-color: #7c3aed; color: #ffffff;">Amount (₹)</th>
        </tr>
      </thead>
      <tbody>
        ${expenses.map((exp, index) => `
          <tr style="background-color: ${index % 2 === 0 ? '#ffffff' : '#f9f9f9'};">
            <td style="border: 1px solid #ddd; padding: 10px; color: #222222;">${format(new Date(exp.expense_date), 'dd/MM/yyyy')}</td>
            <td style="border: 1px solid #ddd; padding: 10px; text-transform: capitalize; color: #222222;">${exp.category}</td>
            <td style="border: 1px solid #ddd; padding: 10px; color: #222222;">${escapeHtml(exp.description || '-')}</td>
            <td style="border: 1px solid #ddd; padding: 10px; text-align: right; color: #222222;">₹${exp.amount.toLocaleString()}</td>
          </tr>
        `).join('')}
        <tr style="background-color: #e8e0f7; font-weight: bold;">
          <td colspan="3" style="border: 1px solid #ddd; padding: 12px; color: #222222;">Total</td>
          <td style="border: 1px solid #ddd; padding: 12px; text-align: right; color: #222222;">₹${totalAmount.toLocaleString()}</td>
        </tr>
      </tbody>
    </table>
    <div style="margin-top: 30px; text-align: center; color: #888888; font-size: 12px;">
      Generated on ${format(new Date(), 'dd MMMM yyyy, hh:mm a')}
    </div>
  `;

  document.body.appendChild(container);

  try {
    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = canvas.width;
    const imgHeight = canvas.height;
    const ratio = Math.min((pdfWidth - 20) / imgWidth, (pdfHeight - 20) / imgHeight);
    const imgX = (pdfWidth - imgWidth * ratio) / 2;
    const imgY = 10;

    pdf.addImage(imgData, 'PNG', imgX, imgY, imgWidth * ratio, imgHeight * ratio);
    pdf.save(`expenses-${monthLabel.replace(' ', '-').toLowerCase()}.pdf`);
  } finally {
    document.body.removeChild(container);
  }
};
