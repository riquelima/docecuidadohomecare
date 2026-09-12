
export const printReport = (elementId) => {
  const printContents = document.getElementById(elementId).innerHTML;
  const originalContents = document.body.innerHTML;

  // Create a clean print environment
  const printContainer = document.createElement('div');
  printContainer.innerHTML = printContents;
  printContainer.className = 'print-container';
  
  // Style specifically for printing
  const style = document.createElement('style');
  style.innerHTML = `
    @media print {
      body * {
        visibility: hidden;
      }
      .print-container, .print-container * {
        visibility: visible;
      }
      .print-container {
        position: absolute;
        left: 0;
        top: 0;
        width: 100%;
        padding: 20px;
        background: white;
        color: black;
      }
      .no-print {
        display: none !important;
      }
      /* Ensure colors print */
      * {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      /* Page breaks */
      .page-break {
        page-break-before: always;
      }
    }
  `;

  document.head.appendChild(style);
  document.body.appendChild(printContainer);

  window.print();

  // Cleanup
  document.body.removeChild(printContainer);
  document.head.removeChild(style);
};
