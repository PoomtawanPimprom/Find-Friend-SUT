export interface Participant {
    participantId: number;
    member: string;
    eventId: string;
    status: string;
}

/** What everyone may see about a person who joined an event. */
export interface EventMember {
    _id: string;
    name: string;
}

export const JOINED_STATUS = 'เข้าร่วม';

/** Why joining or leaving did not work. */
export function joinErrorText({ status }: { status?: number }): string {
    return status === 404 ? 'กิจกรรมนี้ถูกลบไปแล้ว'
        : status === 409 ? 'กิจกรรมนี้เริ่มไปแล้ว'
        : 'บันทึกไม่สำเร็จ ลองอีกครั้ง';
}
