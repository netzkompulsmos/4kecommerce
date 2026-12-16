<?php
declare(strict_types=1);

final class ApplicationMysqliSessionHandler implements SessionHandlerInterface, SessionUpdateTimestampHandlerInterface
{
    private mysqli $connection;
    private ?string $activeLock = null;

    public function __construct(mysqli $connection)
    {
        $this->connection = $connection;
    }

    public function open(string $path, string $name): bool
    {
        return true;
    }

    public function close(): bool
    {
        return $this->releaseLock();
    }

    public function read(string $id): string|false
    {
        if (!$this->acquireLock($id)) {
            return false;
        }

        $name = session_name();
        $statement = $this->connection->prepare('SELECT session_data FROM app_php_sessions WHERE session_name = ? AND session_id = ? AND expires_at > UNIX_TIMESTAMP() LIMIT 1');
        if (!$statement) {
            error_log('Could not prepare MySQL session lookup: ' . $this->connection->error);
            return false;
        }

        $statement->bind_param('ss', $name, $id);
        $read = $statement->execute();
        if (!$read) {
            error_log('Could not execute MySQL session lookup: ' . $statement->error);
            $statement->close();
            return false;
        }

        $row = $statement->get_result()->fetch_assoc();
        $statement->close();
        return is_array($row) ? (string) $row['session_data'] : '';
    }

    public function write(string $id, string $data): bool
    {
        if (!$this->acquireLock($id)) {
            return false;
        }

        $name = session_name();
        $expiresAt = time() + max(43200, (int) ini_get('session.gc_maxlifetime'));
        $statement = $this->connection->prepare('INSERT INTO app_php_sessions (session_name, session_id, session_data, expires_at) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE session_data = VALUES(session_data), expires_at = VALUES(expires_at)');
        if (!$statement) {
            error_log('Could not prepare MySQL session save: ' . $this->connection->error);
            return false;
        }

        $statement->bind_param('sssi', $name, $id, $data, $expiresAt);
        $saved = $statement->execute();
        if (!$saved) {
            error_log('Could not save MySQL session: ' . $statement->error);
        }
        $statement->close();
        return $saved;
    }

    public function destroy(string $id): bool
    {
        if (!$this->acquireLock($id)) {
            return false;
        }

        $name = session_name();
        $statement = $this->connection->prepare('DELETE FROM app_php_sessions WHERE session_name = ? AND session_id = ?');
        if (!$statement) {
            error_log('Could not prepare MySQL session deletion: ' . $this->connection->error);
            return false;
        }

        $statement->bind_param('ss', $name, $id);
        $deleted = $statement->execute();
        if (!$deleted) {
            error_log('Could not delete MySQL session: ' . $statement->error);
        }
        $statement->close();
        return $deleted;
    }

    public function gc(int $max_lifetime): int|false
    {
        $result = $this->connection->query('DELETE FROM app_php_sessions WHERE expires_at <= UNIX_TIMESTAMP()');
        if (!$result) {
            error_log('Could not prune expired MySQL sessions: ' . $this->connection->error);
            return false;
        }

        return $this->connection->affected_rows;
    }

    public function validateId(string $id): bool
    {
        if (!$this->acquireLock($id)) {
            return false;
        }

        $name = session_name();
        $statement = $this->connection->prepare('SELECT 1 FROM app_php_sessions WHERE session_name = ? AND session_id = ? AND expires_at > UNIX_TIMESTAMP() LIMIT 1');
        if (!$statement) {
            error_log('Could not prepare MySQL session validation: ' . $this->connection->error);
            return false;
        }

        $statement->bind_param('ss', $name, $id);
        $valid = $statement->execute() && $statement->get_result()->num_rows === 1;
        if ($statement->errno !== 0) {
            error_log('Could not validate MySQL session: ' . $statement->error);
        }
        $statement->close();
        return $valid;
    }

    public function updateTimestamp(string $id, string $data): bool
    {
        return $this->write($id, $data);
    }

    private function acquireLock(string $id): bool
    {
        $lockName = 'sess_' . substr(hash('sha256', session_name() . "\0" . $id), 0, 59);
        if ($this->activeLock === $lockName) {
            return true;
        }
        if (!$this->releaseLock()) {
            return false;
        }

        $statement = $this->connection->prepare('SELECT GET_LOCK(?, 5) AS acquired');
        if (!$statement) {
            error_log('Could not prepare MySQL session lock: ' . $this->connection->error);
            return false;
        }

        $statement->bind_param('s', $lockName);
        $locked = $statement->execute() && (int) ($statement->get_result()->fetch_assoc()['acquired'] ?? 0) === 1;
        if (!$locked) {
            error_log('Could not acquire MySQL session lock.');
            $statement->close();
            return false;
        }

        $statement->close();
        $this->activeLock = $lockName;
        return true;
    }

    private function releaseLock(): bool
    {
        if ($this->activeLock === null) {
            return true;
        }

        $statement = $this->connection->prepare('SELECT RELEASE_LOCK(?) AS released');
        if (!$statement) {
            error_log('Could not prepare MySQL session lock release: ' . $this->connection->error);
            return false;
        }

        $lockName = $this->activeLock;
        $statement->bind_param('s', $lockName);
        $released = $statement->execute() && (int) ($statement->get_result()->fetch_assoc()['released'] ?? 0) === 1;
        if (!$released) {
            error_log('Could not release MySQL session lock.');
        }
        $statement->close();
        $this->activeLock = null;
        return $released;
    }
}
