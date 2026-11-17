// Дасгал 5: Хэрэглэгчдийн жагсаалт (массив + forEach)
// ------------------------------------------
// API: https://jsonplaceholder.typicode.com/users
// Хариу: 10 хэрэглэгчийн МАССИВ
// [
//   { "id": 1, "name": "Leanne Graham", "email": "Sincere@april.biz",
//     "address": { "city": "Gwenborough" } },
//   ...
// ]
//
// 1. #list, #total элементүүдийг ол.
// 2. async function getUsers() бич:
//      - fetch → json → users (массив)
//      - #total-д массивын уртыг харуул (.length)
//      - users.forEach((user) => { ... }) дотор:
//          li үүсгэж, нэрийг нь бичиж, доор нь <small>-д имэйл, хотыг харуул
//          #list-д appendChild хий
// 3. Хуудас нээгдэхэд getUsers() дууд.
