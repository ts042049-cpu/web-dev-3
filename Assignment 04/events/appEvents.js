import EventEmitter from 'events';

class AppEmitter extends EventEmitter {}
const appEvents = new AppEmitter();

appEvents.on('userRegistered', (user) => {
  console.log(`[event] New user registered: ${user.username} (${user.email})`);
});

appEvents.on('noteCreated', (note) => {
  console.log(`[event] Note created: "${note.title}" by ${note.owner}`);
});

export default appEvents;