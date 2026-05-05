const mysql = require('mysql2');

const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: ''
});

connection.query('CREATE DATABASE IF NOT EXISTS agendamentos_db;', function (err, results, fields) {
  if (err) {
    console.error('Erro ao criar banco de dados:', err.message);
  } else {
    console.log('Banco de dados criado com sucesso (ou já existia)!');
  }
  connection.end();
});
