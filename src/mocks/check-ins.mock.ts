import { CheckIn } from '../app/domain/models';

export const mockCheckIns: CheckIn[] = [
  {
    id: 'c1',
    takenOn: '2027-01-04',
    note: 'Day one',
    photoPath: 'user-1/a.jpg',
    photoUrl: 'https://photos.test/a.jpg',
  },
  {
    id: 'c2',
    takenOn: '2027-02-01',
    note: '',
    photoPath: 'user-1/b.jpg',
    photoUrl: 'https://photos.test/b.jpg',
  },
];
