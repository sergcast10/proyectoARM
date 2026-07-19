const path = require('path');
const fs = require('fs');

const commands = new Map();

// Cargar dinámicamente todos los comandos en la carpeta 'commands'
const commandsDir = path.join(__dirname, 'commands');
if (fs.existsSync(commandsDir)) {
  const files = fs.readdirSync(commandsDir);
  for (const file of files) {
    if (file.endsWith('.js')) {
      const command = require(path.join(commandsDir, file));
      if (command.accion) {
        commands.set(command.accion, command);
      }
    }
  }
}

const getHandler = (accion) => {
  return commands.get(accion) || commands.get('DESCONOCIDO');
};

module.exports = {
  getHandler
};
