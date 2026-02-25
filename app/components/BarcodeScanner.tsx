"use client";
import { useEffect } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';

interface Props {
  onScan: (barcode: string) => void;
}

export default function BarcodeScanner({ onScan }: Props) {
  useEffect(() => {
  // ປະກາດເປັນຟັງຊັນແຍກຂ້າງໃນ
  const initScanner = async () => {
    const scanner = new Html5QrcodeScanner(
      "reader", 
      { fps: 10, qrbox: { width: 250, height: 150 } }, 
      false
    );

    scanner.render(
      async (decodedText) => {
        await onScan(decodedText);
        // ຖ້າຕ້ອງການປິດຫຼັງແກນແລ້ວ
        // await scanner.clear(); 
      },
      (error) => { /* ຈັດການ error ບ່ອນນີ້ */ }
    );

    // ສົ່ງຟັງຊັນ Cleanup ຄືນໃຫ້ React
    return () => {
      scanner.clear().catch(e => console.error(e));
    };
  };

  initScanner();
}, [onScan]); // ໃສ່ Dependency ໃຫ້ຖືກຕ້ອງ

  return (
    <div className="max-w-md mx-auto">
      <div id="reader"></div>
    </div>
  );
}