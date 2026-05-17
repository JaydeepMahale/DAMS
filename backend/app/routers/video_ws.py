import json
from collections import defaultdict

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

router = APIRouter(tags=["video-ws"])

# room_id -> list of websockets
_rooms: dict[str, list[WebSocket]] = defaultdict(list)


@router.websocket("/ws/video/{room_id}")
async def video_signaling(websocket: WebSocket, room_id: str):
    await websocket.accept()
    _rooms[room_id].append(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            # Relay to other peers in room
            for peer in _rooms[room_id]:
                if peer is not websocket and peer.client_state.name == "CONNECTED":
                    try:
                        await peer.send_text(data)
                    except Exception:
                        pass
    except WebSocketDisconnect:
        pass
    finally:
        if websocket in _rooms[room_id]:
            _rooms[room_id].remove(websocket)
        if not _rooms[room_id]:
            del _rooms[room_id]
