import { http, HttpResponse } from 'msw';
import formConfig from '../../_examples/contact.json';

export const handlers = [
  http.get('http://localhost:3001/form*.json', () => HttpResponse.json(formConfig)),
];
