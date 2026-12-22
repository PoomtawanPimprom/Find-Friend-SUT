import { formatDate } from '@angular/common';
import { Pipe, PipeTransform } from '@angular/core';

const THAI_MONTHS = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
];
const BUDDHIST_YEAR_OFFSET = 543;

/** Example: "5 มกราคม 2568 เวลา 09:30 น." */
@Pipe({
    name: 'thaiDateTime',
    standalone: false
})
export class ThaiDateTimePipe implements PipeTransform {
  transform(value: string): string {
    const date = new Date(value);
    const month = THAI_MONTHS[date.getMonth()];
    const year = date.getFullYear() + BUDDHIST_YEAR_OFFSET;
    return `${date.getDate()} ${month} ${year} เวลา ${formatDate(date, 'HH:mm', 'en-US')} น.`;
  }
}
