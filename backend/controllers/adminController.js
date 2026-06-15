const { seedMedicalData } = require('../utils/medicalSeeder');

exports.seedDatabase = async (req, res) => {
  try {
    const result = await seedMedicalData();
    res.json({ 
        success: true, 
        message: 'Base de datos médica poblada', 
        result 
    });
  } catch (error) {
    res.status(500).json({ 
        success: false, 
        error: error.message 
    });
  }
};
