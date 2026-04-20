import React from "react";
import Image from "next/image";

const Header = () => {
  return (
    <header className="sticky top-0 z-50 border-b border-gray-200 bg-white">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-2 sm:h-16 sm:px-4 lg:px-8">
        <div className="flex items-center">
          <Image
            src="/logo.png"
            alt="BillForge Logo"
            width={32}
            height={32}
            className="mr-2 h-6 w-6 sm:h-8 sm:w-8"
          />
          <div>
            <span className="text-lg font-bold text-gray-800 sm:text-xl lg:text-2xl">
              BillForge
            </span>
            <p className="hidden text-xs text-gray-500 sm:block">
              GST invoice generator for Indian businesses
            </p>
          </div>
        </div>
        <div className="hidden rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 md:flex">
          Live PDF preview
        </div>
      </div>
    </header>
  );
};

export default Header;
