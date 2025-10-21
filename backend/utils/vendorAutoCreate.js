import Vendor from "../models/Vendor.model.js";

const vendorAutoCreate = async (req, res, next) => {
  try {
    // Only process if user is authenticated and has description
    if (req.user && req.user.description) {
      const vendorName = req.user.description.split("_")[1];

      if (vendorName) {
        const vendorNameUpper = vendorName.toUpperCase();

        // Check if vendor already exists
        const existingVendor = await Vendor.findOne({
          name: vendorNameUpper,
          org: req.user.org,
        });

        if (!existingVendor) {
          // Create new vendor with current user as member
          await Vendor.create({
            name: vendorNameUpper,
            org: req.user.org,
            members: [
              {
                username: req.user.username,
                _id: req.user._id,
                email: req.user.email,
              },
            ],
          });
          console.log(
            `Auto-created vendor: ${vendorNameUpper} for org: ${req.user.org}`
          );
        } else {
          // Check if user is already a member
          const isMember = existingVendor.members.some(
            (member) => member._id === req.user._id
          );

          if (!isMember) {
            // Add user to existing vendor
            await Vendor.updateOne(
              { _id: existingVendor._id },
              {
                $push: {
                  members: {
                    username: req.user.username,
                    _id: req.user._id,
                    email: req.user.email,
                  },
                },
              }
            );
            console.log(
              `Added user ${req.user.username} to existing vendor: ${vendorNameUpper}`
            );
          }
        }
      }
    }

    next();
  } catch (error) {
    console.error("Vendor auto-create middleware error:", error);
    // Don't block the request if vendor creation fails
    next();
  }
};

export default vendorAutoCreate;
