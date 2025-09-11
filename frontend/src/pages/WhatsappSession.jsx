import PengelolaSideBarMenu from "@/components/PengelolasSideBarMenu";
import { IconBrandWhatsapp } from "@tabler/icons-react";
import React from "react";

const WhatsappSession = () => {
  return (
    <PengelolaSideBarMenu>
      <div className="flex flex-col gap-4 p-4">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
          <h1 className="text-2xl font-bold text-white">
            Whatsapp Session Renewal/Change
          </h1>
        </div>
        {/* content */}
        <a
          href="/management/config/whatsapp/session"
          target="_blank"
          rel="noopener noreferrer"
        >
          <button className="btn flex items-center gap-x-2 bg-green-400 text-primary-content">
            <IconBrandWhatsapp className="text-primary-content" size={20} />
            Go to third party Whatsapp Session Dashboard
          </button>
        </a>
      </div>
    </PengelolaSideBarMenu>
  );
};

export default WhatsappSession;
