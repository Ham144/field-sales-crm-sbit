import PengelolaSideBarMenu from "@/components/PengelolasSideBarMenu";
import { IconBrandWhatsapp } from "@tabler/icons-react";
import { ArrowRight } from "lucide-react";
import React from "react";

const WhatsappSession = () => {
  return (
    <PengelolaSideBarMenu>
      <div className="flex min-h-[80vh] overflow-y-hidden justify-center items-center flex-col gap-4 p-4">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
          <h1 className="text-2xl font-bold text-white">
            Whatsapp Session Renewal/Change
          </h1>
        </div>
        {/* content */}
        <a
          href="http://192.168.169.12:5679/dashboard/"
          target="_blank"
          rel="noopener noreferrer"
        >
          <button className="btn flex items-center gap-x-2 bg-green-400 text-center mx-auto text-primary-content">
            <IconBrandWhatsapp className="text-primary-content" size={20} />
            WAHA <ArrowRight />
          </button>
        </a>
        <span className="badge text-center mx-auto">
          Go to third party Whatsapp Session Dashboard
        </span>
      </div>
    </PengelolaSideBarMenu>
  );
};

export default WhatsappSession;
