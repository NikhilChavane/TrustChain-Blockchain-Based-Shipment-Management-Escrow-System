// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title TrustChain Escrow — secure marketplace escrow with role checks and reentrancy protection
contract TrustChainEscrow {
    enum OrderStatus {
        None,
        Created,
        Funded,
        Shipped,
        Delivered
    }

    struct Order {
        address seller;
        address buyer;
        string name;
        string description;
        uint256 priceWei;
        OrderStatus status;
    }

    uint256 public orderCounter;
    mapping(uint256 => Order) public orders;
    mapping(uint256 => uint256) private lockedWei;

    bool private _entered;
    modifier nonReentrant() {
        require(!_entered, "ReentrancyGuard: reentrant call");
        _entered = true;
        _;
        _entered = false;
    }

    event OrderCreated(
        uint256 indexed orderId,
        address indexed seller,
        string name,
        string description,
        uint256 priceWei
    );
    event Deposit(uint256 indexed orderId, address indexed buyer, uint256 amount);
    event Shipped(uint256 indexed orderId);
    event Delivered(uint256 indexed orderId, uint256 releasedWei);

    /// @notice Seller creates a new order listing (price in wei)
    function createOrder(
        string calldata name,
        string calldata description,
        uint256 priceWei
    ) external returns (uint256 orderId) {
        require(priceWei > 0, "price must be positive");
        require(bytes(name).length > 0, "name required");

        orderId = ++orderCounter;
        orders[orderId] = Order({
            seller: msg.sender,
            buyer: address(0),
            name: name,
            description: description,
            priceWei: priceWei,
            status: OrderStatus.Created
        });

        emit OrderCreated(orderId, msg.sender, name, description, priceWei);
    }

    /// @notice Buyer locks exact ETH for an order
    function deposit(uint256 orderId) external payable nonReentrant {
        Order storage o = orders[orderId];
        require(o.status == OrderStatus.Created, "not open for deposit");
        require(o.seller != address(0), "invalid order");
        require(msg.sender != o.seller, "seller cannot deposit");
        require(o.buyer == address(0), "already funded");
        require(msg.value == o.priceWei, "exact ETH required");

        o.buyer = msg.sender;
        o.status = OrderStatus.Funded;
        lockedWei[orderId] = msg.value;

        emit Deposit(orderId, msg.sender, msg.value);
    }

    /// @notice Seller marks order as shipped (only after funded)
    function markShipped(uint256 orderId) external {
        Order storage o = orders[orderId];
        require(msg.sender == o.seller, "only seller");
        require(o.status == OrderStatus.Funded, "must be funded");

        o.status = OrderStatus.Shipped;
        emit Shipped(orderId);
    }

    /// @notice Buyer confirms delivery; escrow releases funds to seller
    function confirmDelivery(uint256 orderId) external nonReentrant {
        Order storage o = orders[orderId];
        require(msg.sender == o.buyer, "only buyer");
        require(o.status == OrderStatus.Shipped, "must be shipped");

        o.status = OrderStatus.Delivered;
        uint256 amount = lockedWei[orderId];
        require(amount > 0, "nothing to release");
        lockedWei[orderId] = 0;

        (bool ok, ) = payable(o.seller).call{value: amount}("");
        require(ok, "transfer failed");

        emit Delivered(orderId, amount);
    }

    /// @notice Read escrow balance for an order (for UI)
    function getLockedWei(uint256 orderId) external view returns (uint256) {
        return lockedWei[orderId];
    }
}
