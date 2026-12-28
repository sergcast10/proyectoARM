const { seedMedicalData } = require('../utils/medicalSeeder');
const logAction = require('../utils/logAction');

exports.seedDatabase = async (req, res) => {
  try {
    const result = await seedMedicalData();

    await logAction({
      userId: req.user?.id || req.usuario?.id || null,
      nickname: req.user?.nickname || req.usuario?.nickname || 'Administrador',
      action: 'MANTENIMIENTO: Poblado / Sembrado de datos médicos del sistema',
      req,
      io: req.app?.get('io')
    });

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
