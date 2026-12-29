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
    image: string;
}

export const JOINED_STATUS = 'เข้าร่วม';
