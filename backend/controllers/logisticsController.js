
const LogisticsProvider = require("../models/LogisticsProvider");

// GET ALL LOGISTICS PROVIDERS
const getLogisticsProviders = async (req, res) => {
  try {
    const providers = await LogisticsProvider.find().sort({
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      count: providers.length,
      providers,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// GET SINGLE LOGISTICS PROVIDER
const getLogisticsProviderById = async (req, res) => {
  try {
    const provider = await LogisticsProvider.findById(req.params.id);

    if (!provider) {
      return res.status(404).json({
        success: false,
        message: "Logistics provider not found",
      });
    }

    res.status(200).json({
      success: true,
      provider,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// CREATE LOGISTICS PROVIDER
const createLogisticsProvider = async (req, res) => {
  try {
    const {
      companyName,
      providerCode,
      contactPerson,
      email,
      phone,
      serviceAreas,
      services,
      contractStart,
      contractEnd,
      contractValue,
      status,
    } = req.body;

    if (
      !companyName ||
      !providerCode ||
      !contactPerson ||
      !email ||
      !phone
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields",
      });
    }

    if (contractStart && contractEnd &&
        new Date(contractEnd) < new Date(contractStart)) {
      return res.status(400).json({
        success: false,
        message: "Contract end date cannot be before start date",
      });
    }

    const existingProvider = await LogisticsProvider.findOne({
      providerCode: providerCode.trim().toUpperCase(),
    });

    if (existingProvider) {
      return res.status(409).json({
        success: false,
        message: "Provider code already exists",
      });
    }

    const provider = await LogisticsProvider.create({
      companyName,
      providerCode,
      contactPerson,
      email,
      phone,
      serviceAreas,
      services,
      contractStart,
      contractEnd,
      contractValue,
      status,
    });

    res.status(201).json({
      success: true,
      message: "Logistics provider created successfully",
      provider,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// UPDATE LOGISTICS PROVIDER
const updateLogisticsProvider = async (req, res) => {
  try {
    const {
      companyName,
      providerCode,
      contactPerson,
      email,
      phone,
      serviceAreas,
      services,
      contractStart,
      contractEnd,
      contractValue,
      status,
    } = req.body;

    if (contractStart && contractEnd &&
        new Date(contractEnd) < new Date(contractStart)) {
      return res.status(400).json({
        success: false,
        message: "Contract end date cannot be before start date",
      });
    }

    const provider = await LogisticsProvider.findById(req.params.id);

    if (!provider) {
      return res.status(404).json({
        success: false,
        message: "Logistics provider not found",
      });
    }

    if (providerCode) {
      const duplicate = await LogisticsProvider.findOne({
        providerCode: providerCode.trim().toUpperCase(),
        _id: { $ne: provider._id },
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "Provider code already exists",
        });
      }
    }

    const updates = {
      companyName,
      providerCode,
      contactPerson,
      email,
      phone,
      serviceAreas,
      services,
      contractStart,
      contractEnd,
      contractValue,
      status,
    };

    Object.keys(updates).forEach((key) => {
      if (updates[key] !== undefined) {
        provider[key] = updates[key];
      }
    });

    await provider.save();

    res.status(200).json({
      success: true,
      message: "Logistics provider updated successfully",
      provider,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// DELETE LOGISTICS PROVIDER
const deleteLogisticsProvider = async (req, res) => {
  try {
    const provider = await LogisticsProvider.findById(req.params.id);

    if (!provider) {
      return res.status(404).json({
        success: false,
        message: "Logistics provider not found",
      });
    }

    await provider.deleteOne();

    res.status(200).json({
      success: true,
      message: "Logistics provider deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  getLogisticsProviders,
  getLogisticsProviderById,
  createLogisticsProvider,
  updateLogisticsProvider,
  deleteLogisticsProvider,
};
