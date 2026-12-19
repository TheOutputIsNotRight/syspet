#!/bin/bash
# Give Miro a small "food bowl": a 1.2 GB disk stored inside a file.
# A 1 GB file fills it, so the hungry mood can be shown on any machine.
# Run with sudo. To remove it: umount /mnt/bowl && rm /var/tmp/bowl.img
set -e

IMAGE=/var/tmp/bowl.img
BOWL=/mnt/bowl

if mountpoint -q "$BOWL"; then
  echo "The bowl is already at $BOWL"
  exit
fi

if [[ ! -f $IMAGE ]]; then
  truncate -s 1200M "$IMAGE"
  mkfs.ext4 -q "$IMAGE"
fi
mkdir -p "$BOWL"
mount -o loop "$IMAGE" "$BOWL"
chmod 777 "$BOWL"
df -h "$BOWL"
