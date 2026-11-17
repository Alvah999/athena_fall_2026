// Дасгал 4: Санамсаргүй хүний карт (дотор дотроо объект)
// ------------------------------------------
// API: https://randomuser.me/api/
// Хариу (товчилсон):
// {
//   "results": [
//     {
//       "name": { "first": "Anna", "last": "Smith" },
//       "email": "anna@example.com",
//       "location": { "country": "Canada" },
//       "picture": { "large": "https://...jpg" }
//     }
//   ]
// }
//
// 1. #btn, #card элементүүдийг ол.
// 2. async function getPerson() бич:
//      - fetch → json
//      - const person = data.results[0];   ← массивын эхний элемент!
// 3. #card-ийн innerHTML-д template literal (`...${}...`) ашиглан:
//      зураг, бүтэн нэр, имэйл, улс-ыг харуул.
// 4. Товч дарахад болон хуудас нээгдэхэд getPerson() дуудагдана.
