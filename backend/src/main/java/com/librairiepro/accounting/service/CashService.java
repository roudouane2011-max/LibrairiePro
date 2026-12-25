package com.librairiepro.accounting.service;

import com.librairiepro.accounting.domain.CashAccount;
import com.librairiepro.accounting.domain.CashSession;
import com.librairiepro.accounting.domain.CashTransaction;
import com.librairiepro.accounting.dto.AccountingDtos;
import com.librairiepro.accounting.repository.CashAccountRepository;
import com.librairiepro.accounting.repository.CashSessionRepository;
import com.librairiepro.accounting.repository.CashTransactionRepository;
import com.librairiepro.users.User;
import com.librairiepro.users.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
@Transactional
public class CashService {

    private static final Logger log = LoggerFactory.getLogger(CashService.class);
    private static final DateTimeFormatter NUM_FMT = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");

    private final CashAccountRepository accountRepository;
    private final CashSessionRepository sessionRepository;
    private final CashTransactionRepository txRepository;
    private final UserRepository userRepository;

    public CashService(CashAccountRepository accountRepository,
                       CashSessionRepository sessionRepository,
                       CashTransactionRepository txRepository,
                       UserRepository userRepository) {
        this.accountRepository = accountRepository;
        this.sessionRepository = sessionRepository;
        this.txRepository = txRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<AccountingDtos.CashAccountDto> listAccounts() {
        return accountRepository.findByActiveTrue().stream().map(this::toAccountDto).toList();
    }

    @Transactional(readOnly = true)
    public AccountingDtos.CashSessionDto getCurrentSession(Long userId) {
        return sessionRepository.findFirstByUserIdAndStatusOrderByOpenedAtDesc(userId, "OPEN")
                .map(this::toSessionDto).orElse(null);
    }

    // ═══════════════════════════════════════════════════════════════
    //  OPEN SESSION
    // ═══════════════════════════════════════════════════════════════

    public AccountingDtos.CashSessionDto openSession(AccountingDtos.OpenSessionRequest req, Long userId) {
        CashAccount account = accountRepository.findById(req.cashAccountId())
                .orElseThrow(() -> new IllegalArgumentException("Cash account not found: " + req.cashAccountId()));

        // ─── 1. User cannot have two open sessions (any account) ───
        sessionRepository.findFirstByUserIdAndStatusOrderByOpenedAtDesc(userId, "OPEN")
                .ifPresent(s -> {
                    throw new IllegalStateException(
                            "لديك جلسة صندوق مفتوحة بالفعل: " + s.getSessionNumber() +
                            " — يجب إغلاقها قبل فتح جلسة جديدة");
                });

        // ─── 2. Cash account cannot have two open sessions ───
        sessionRepository.findFirstByCashAccountIdAndStatusOrderByOpenedAtDesc(account.getId(), "OPEN")
                .ifPresent(s -> {
                    throw new IllegalStateException(
                            "يوجد جلسة مفتوحة على هذا الصندوق: " + s.getSessionNumber());
                });

        BigDecimal opening = req.openingBalance() == null ? BigDecimal.ZERO : req.openingBalance();

        String sessionNum = "CS-" + LocalDateTime.now().format(NUM_FMT)
                + "-" + String.format("%04d", (int)(Math.random() * 10000));

        CashSession session = CashSession.builder()
                .sessionNumber(sessionNum)
                .cashAccountId(account.getId())
                .commercialRegisterId(req.commercialRegisterId())
                .userId(userId)
                .openedAt(Instant.now())
                .openingBalance(opening)
                .expectedBalance(opening)
                .totalIn(BigDecimal.ZERO)
                .totalOut(BigDecimal.ZERO)
                .differenceAmount(BigDecimal.ZERO)
                .status("OPEN")
                .build();

        CashSession saved = sessionRepository.save(session);
        log.info("Cash session {} opened by user {} on account {} with balance {}",
                sessionNum, userId, account.getId(), opening);

        return toSessionDto(saved);
    }

    // ═══════════════════════════════════════════════════════════════
    //  CLOSE SESSION (with pessimistic lock)
    // ═══════════════════════════════════════════════════════════════

    public AccountingDtos.CashSessionDto closeSession(Long sessionId, AccountingDtos.CloseSessionRequest req) {
        CashSession session = sessionRepository.findByIdForUpdate(sessionId)
                .orElseThrow(() -> new IllegalArgumentException("Session not found: " + sessionId));

        if (!"OPEN".equals(session.getStatus())) {
            throw new IllegalStateException("جلسة الصندوق مغلقة مسبقاً");
        }

        BigDecimal actual = req.actualBalance() == null ? session.getExpectedBalance() : req.actualBalance();
        BigDecimal diff = actual.subtract(session.getExpectedBalance());

        session.setActualBalance(actual);
        session.setDifferenceAmount(diff);
        session.setClosedAt(Instant.now());
        session.setStatus("CLOSED");
        session.setClosingNotes(req.closingNotes());

        CashSession saved = sessionRepository.save(session);
        log.info("Cash session {} closed: expected={}, actual={}, diff={}",
                session.getSessionNumber(), session.getExpectedBalance(), actual, diff);

        return toSessionDto(saved);
    }

    // ═══════════════════════════════════════════════════════════════
    //  RECORD TRANSACTION (requires an open session)
    // ═══════════════════════════════════════════════════════════════

    public AccountingDtos.CashTxDto recordTransaction(AccountingDtos.CreateCashTxRequest req, Long userId) {
        CashAccount account = accountRepository.findById(req.cashAccountId())
                .orElseThrow(() -> new IllegalArgumentException("Cash account not found: " + req.cashAccountId()));

        BigDecimal amount = req.amount() == null ? BigDecimal.ZERO : req.amount();
        if (amount.signum() <= 0) {
            throw new IllegalArgumentException("Amount must be positive");
        }

        // ─── Require an open session (prevents untracked movements) ───
        CashSession session = sessionRepository
                .findFirstByCashAccountIdAndStatusOrderByOpenedAtDesc(account.getId(), "OPEN")
                .orElseThrow(() -> new IllegalStateException(
                        "لا يمكن تسجيل حركة صندوق بدون جلسة مفتوحة. " +
                        "يرجى فتح جلسة من صفحة الصندوق أولاً."));

        // ─── Validate balance doesn't go negative for withdrawals ───
        BigDecimal current = account.getCurrentBalance();
        boolean isIn = "RECEIPT".equalsIgnoreCase(req.type()) || "TRANSFER_IN".equalsIgnoreCase(req.type());
        BigDecimal after;
        if (isIn) {
            after = current.add(amount);
        } else {
            if (current.compareTo(amount) < 0) {
                throw new IllegalStateException(
                        "رصيد الصندوق غير كافٍ: المتوفر " + current + "، المطلوب " + amount);
            }
            after = current.subtract(amount);
        }

        account.setCurrentBalance(after);
        accountRepository.save(account);

        if (isIn) {
            session.setTotalIn(session.getTotalIn().add(amount));
            session.setExpectedBalance(session.getExpectedBalance().add(amount));
        } else {
            session.setTotalOut(session.getTotalOut().add(amount));
            session.setExpectedBalance(session.getExpectedBalance().subtract(amount));
        }
        sessionRepository.save(session);

        String txNum = "CTX-" + LocalDateTime.now().format(NUM_FMT)
                + "-" + String.format("%04d", (int)(Math.random() * 10000));

        CashTransaction tx = CashTransaction.builder()
                .txNumber(txNum)
                .cashAccountId(account.getId())
                .commercialRegisterId(req.commercialRegisterId())
                .sessionId(session.getId())
                .type(req.type().toUpperCase())
                .amount(amount)
                .balanceAfter(after)
                .reference(req.reference())
                .notes(req.notes())
                .createdBy(userId)
                .build();

        CashTransaction saved = txRepository.save(tx);
        log.info("Cash tx {} recorded: type={}, amount={}, session={}",
                txNum, req.type(), amount, session.getSessionNumber());

        return toTxDto(saved);
    }

    @Transactional(readOnly = true)
    public Page<AccountingDtos.CashSessionDto> listSessions(int page, int size) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        return sessionRepository.findAllByOrderByOpenedAtDesc(PageRequest.of(Math.max(page, 0), safeSize))
                .map(this::toSessionDto);
    }

    @Transactional(readOnly = true)
    public Page<AccountingDtos.CashTxDto> listTransactions(Long cashAccountId, int page, int size) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        PageRequest pr = PageRequest.of(Math.max(page, 0), safeSize);
        if (cashAccountId != null) {
            return txRepository.findByCashAccountIdOrderByCreatedAtDesc(cashAccountId, pr).map(this::toTxDto);
        }
        return txRepository.findAllByOrderByCreatedAtDesc(pr).map(this::toTxDto);
    }

    private AccountingDtos.CashAccountDto toAccountDto(CashAccount a) {
        return new AccountingDtos.CashAccountDto(
                a.getId(), a.getName(), a.getType(), a.getAccountCode(),
                a.getAccountNumber(), a.getCurrentBalance(), a.getActive(),
                a.getCommercialRegisterId()
        );
    }

    private AccountingDtos.CashSessionDto toSessionDto(CashSession s) {
        String accName = accountRepository.findById(s.getCashAccountId()).map(CashAccount::getName).orElse("");
        String userName = userRepository.findById(s.getUserId()).map(User::getFullName).orElse("");
        return new AccountingDtos.CashSessionDto(
                s.getId(), s.getSessionNumber(), s.getCashAccountId(), accName,
                s.getUserId(), userName, s.getOpenedAt(), s.getOpeningBalance(),
                s.getClosedAt(), s.getTotalIn(), s.getTotalOut(), s.getExpectedBalance(),
                s.getActualBalance(), s.getDifferenceAmount(), s.getStatus(), s.getClosingNotes(),
                s.getCommercialRegisterId()
        );
    }

    private AccountingDtos.CashTxDto toTxDto(CashTransaction tx) {
        String accName = accountRepository.findById(tx.getCashAccountId()).map(CashAccount::getName).orElse("");
        return new AccountingDtos.CashTxDto(
                tx.getId(), tx.getTxNumber(), tx.getCashAccountId(), accName,
                tx.getSessionId(), tx.getType(), tx.getAmount(), tx.getBalanceAfter(),
                tx.getSourceType(), tx.getSourceId(), tx.getReference(), tx.getNotes(), tx.getCreatedAt(),
                tx.getCommercialRegisterId()
        );
    }
}
