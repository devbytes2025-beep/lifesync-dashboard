import { format } from 'date-fns';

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
  // Create a simple HTML-based PDF using print
  const totalAmount = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  
  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Expense Report - ${monthLabel}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; }
        h1 { color: #333; font-size: 24px; margin-bottom: 20px; }
        h2 { color: #666; font-size: 18px; margin-bottom: 10px; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
        th { background-color: #7c3aed; color: white; }
        tr:nth-child(even) { background-color: #f9f9f9; }
        .total-row { font-weight: bold; background-color: #e8e0f7 !important; }
        .header { text-align: center; margin-bottom: 30px; }
        .footer { margin-top: 30px; text-align: center; color: #888; font-size: 12px; }
        @media print {
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>Lifesync Expense Report</h1>
        <h2>${monthLabel}</h2>
      </div>
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Category</th>
            <th>Description</th>
            <th>Amount (₹)</th>
          </tr>
        </thead>
        <tbody>
          ${expenses.map(exp => `
            <tr>
              <td>${format(new Date(exp.expense_date), 'dd/MM/yyyy')}</td>
              <td>${exp.category.charAt(0).toUpperCase() + exp.category.slice(1)}</td>
              <td>${exp.description || '-'}</td>
              <td>₹${exp.amount.toLocaleString()}</td>
            </tr>
          `).join('')}
          <tr class="total-row">
            <td colspan="3">Total</td>
            <td>₹${totalAmount.toLocaleString()}</td>
          </tr>
        </tbody>
      </table>
      <div class="footer">
        Generated on ${format(new Date(), 'dd MMMM yyyy, hh:mm a')}
      </div>
      <script>
        window.onload = function() { window.print(); window.close(); }
      </script>
    </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
};
